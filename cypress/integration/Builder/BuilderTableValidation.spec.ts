import {
    BUILDER_TABLE_NAMES,
    builderTableAssertCell,
    builderTableAssertCellError,
    builderTableAssertRowsInError,
    builderTableAssertSaveAccepted,
    builderTableAssertSavedColumn,
    builderTableAssertSaves,
    builderTableAssertStatus,
    builderTableBlur,
    builderTableClear,
    builderTableCloseErrorDialog,
    builderTableFailSaves,
    builderTableInput,
    builderTableOpen,
    builderTableRetry,
    builderTableRows,
    builderTableSave,
    builderTableType,
    builderTableWait
} from "./builderTableUtils";

/**
 * The validation of an autosaved table of the schema builder (Server UI), and leaving its page : the measures of a
 * measure group (see builderTableUtils). See builderUtils for the prerequisites.
 *
 * The free text of a row : its rollupHierarchy (any text, never in error).
 *
 * Not tested here (cannot be observed from a browser) : which rows are validated on a change (only the changed one or
 * all of them) and that the rows not changed keep their object (same references) : the unit tests of the application.
 */

const SCHEMA = "Cypress Table Validation";

/**
 * Long enough for any timer of the page (the pause of the autosave is 1s).
 */
const LONG_WAIT = 10000;

/**
 * The link of the sidebar to the schema properties : another page of the builder (in-app navigation : the page of the
 * table is unmounted, no page load).
 */
const PROPERTIES_LINK = "a.UxSidebarNavItem-navListItemText[href*='uc=SchemaProps']";

/**
 * The focus losses of the elements of the page (blur, focusout) seen since watchFocusLoss() ; stopped (not seen by the
 * application) while stop.
 */
const focusLoss = {events: [] as string[], stop: false};

/**
 * Watches the focus losses of the elements of the page (see focusLoss) : listeners of the window in the capture phase,
 * i.e., before any listener of the application (React listens on its root element).
 */
function watchFocusLoss() {

    cy.window().then(win => {

        focusLoss.events = [];
        focusLoss.stop = false;

        const listener = (event: FocusEvent) => {
            if (event.target instanceof win.Element) {
                focusLoss.events.push(event.type + " " + event.target.tagName + (focusLoss.stop ? " (stopped)" : ""));
                focusLoss.stop && event.stopImmediatePropagation();
            }
        };

        win.addEventListener("focusout", listener, true);
        win.addEventListener("blur", listener, true);

    });

}

/**
 * Leaves the page of the table WITHOUT blurring the focused cell (see watchFocusLoss(), called after the typing) : a
 * click event dispatched on the Properties link of the sidebar (not a click of Cypress or of a user : the focus does not
 * move). Asserted :
 *
 *      - the cell still has the focus when the navigation starts, and no focus loss happened since watchFocusLoss(),
 *      - the navigation is in-app : the click is handled by the application (default prevented), the window is the same
 *        one (no page load), the URL is the schema properties and the table is gone (unmounted).
 *
 * The browser (Chromium) fires blur and focusout on the focused input when it is removed from the page (the unmount) :
 * they are stopped before the application sees them, from the click until the table is gone. Otherwise the save on blur
 * of the cell (not the save when leaving the page) would save the rename : as with a browser that fires no blur on the
 * removal of an element (e.g., Firefox).
 */
function leavePageWithoutBlur(row: number, column: "name" | "rollupHierarchy") {

    builderTableInput(row, column).should("have.focus").then($input => {

        const input = $input[0];
        const doc = input.ownerDocument;
        const win = doc.defaultView!;

        const link = doc.querySelector(PROPERTIES_LINK);
        expect(link, "the Properties link of the sidebar").to.exist;

        (win as any).cypressSamePage = true;

        // The checks and the click in the same task : nothing can happen between them.
        expect(doc.activeElement, "the focus when the navigation starts").to.eq(input);
        expect(focusLoss.events, "the focus losses before the navigation").to.deep.eq([]);

        focusLoss.stop = true;

        const click = new win.MouseEvent("click", {bubbles: true, cancelable: true, button: 0, view: win});
        link!.dispatchEvent(click);

        expect(click.defaultPrevented, "the click handled by the application (in-app navigation)").to.eq(true);

    });

    cy.location("search").should("contain", "uc=SchemaProps");
    cy.window().should("have.property", "cypressSamePage", true);
    cy.get(".UxModelEditor-root .UxTableCellTextReadOnly-table").should("not.exist");

    cy.then(() => focusLoss.stop = false);

}

/**
 * Opens the table again (a new page load, the real clock) : e.g., the names as persisted by the server.
 *
 * @param reload true : a reload of the current page (the measure group), false : opened from the tree of the Measures
 *               page.
 */
function reopenTable(reload: boolean) {

    // The real clock : the page loads as usual.
    cy.clock().then(clock => clock.restore());

    if (reload) {
        cy.location("search").should("contain", "uc=MeasureGroup");
        cy.reload();
    } else {
        cy.visit("/icCube/console/builder?uc=Measures&schemaName=" + encodeURIComponent(SCHEMA));
        cy.contains(".UxLazyTreeBoardNode-caption", /^Facts$/).click();
    }

    cy.location("search").should("contain", "uc=MeasureGroup");
    cy.contains(".UxModelEditor-root button[role='tab']", "Measures").click();
    builderTableRows().should("have.length", BUILDER_TABLE_NAMES.length);

}

/**
 * An empty name in a row (mandatory : an error), left : nothing saved, the page is invalid.
 */
function emptyName(row: number) {

    builderTableClear(row, "name");
    builderTableBlur(row, "name");

    builderTableAssertCell(row, "name", "");
    builderTableAssertRowsInError([row]);
    builderTableAssertStatus("invalid");

    builderTableWait(LONG_WAIT);
    builderTableAssertSaves(0);

}

/**
 * Row 2 has an empty name ; the free text of another row is changed : still nothing saved, row 2 still in error (the
 * errors of the other rows are kept : not dropped by the validation of the changed row).
 */
function editAnotherRowWhileInvalid(row: number) {

    emptyName(2);

    // A single character : the text itself is not the point.
    builderTableType(row, "rollupHierarchy", "X");
    builderTableAssertCell(row, "rollupHierarchy", "X");

    // The pause of the autosave (and much more).
    builderTableWait(LONG_WAIT);
    builderTableAssertSaves(0);
    builderTableAssertRowsInError([2]);
    builderTableAssertCellError(2, "name", true);
    builderTableAssertCell(2, "name", "");
    builderTableAssertStatus("invalid");

    // Leaving the field : neither.
    builderTableBlur(row, "rollupHierarchy");
    builderTableWait(LONG_WAIT);
    builderTableAssertSaves(0);
    builderTableAssertRowsInError([2]);
    builderTableAssertStatus("invalid");

    // Row 2 named again (a single character) : a single save, with the change of the free text (kept, not lost).
    builderTableType(2, "name", "Z");
    builderTableBlur(2, "name");

    builderTableAssertSaves(1);
    builderTableAssertSavedColumn(0, "name", ["Amount", "Quantity", "Z"]);
    builderTableAssertSavedColumn(0, "rollupHierarchy", [0, 1, 2].map(index => index === row ? "X" : ""));
    builderTableAssertSaveAccepted(0);
    builderTableAssertRowsInError([]);
    builderTableAssertStatus("saved");

}

describe("Builder : validation of a table, leaving its page", () => {

    beforeEach(() => {

        cy.loginServerUI();

        // The test schema as uploaded : only that schema is changed.
        builderTableOpen(SCHEMA);

    });

    it("17. an empty name : that row only in error, invalid, nothing saved", () => {

        builderTableClear(0, "name");
        builderTableBlur(0, "name");

        builderTableAssertCell(0, "name", "");
        builderTableAssertCellError(0, "name", true);
        builderTableAssertRowsInError([0]);
        builderTableAssertStatus("invalid");

        builderTableWait(LONG_WAIT);
        builderTableAssertSaves(0);
        builderTableAssertRowsInError([0]);
        builderTableAssertStatus("invalid");

    });

    it("18. an empty name in row 2, the free text of row 1 changed : nothing saved, row 2 still in error", () => {

        editAnotherRowWhileInvalid(1);

    });

    it("19. an empty name in row 2, the free text of row 0 changed : nothing saved, row 2 still in error", () => {

        editAnotherRowWhileInvalid(0);

    });

    it("20. the invalid name fixed and left : a single save, with the fixed name, no row in error", () => {

        emptyName(0);

        builderTableType(0, "name", "Revenue");
        builderTableAssertCell(0, "name", "Revenue");
        builderTableBlur(0, "name");

        builderTableAssertSaves(1);
        builderTableAssertSavedColumn(0, "name", ["Revenue", "Quantity", "Count"]);
        builderTableSave(0).then(save => expect(save.rows.map(row => row.errors), "the errors of the saved rows").to.deep.eq([{}, {}, {}]));
        builderTableAssertSaveAccepted(0);

        builderTableAssertRowsInError([]);
        builderTableAssertStatus("saved");

        builderTableWait(LONG_WAIT);
        builderTableAssertSaves(1);

        // Leaving the page (the name focused, not changed) : nothing more to save.
        builderTableInput(0, "name").click();
        watchFocusLoss();
        leavePageWithoutBlur(0, "name");
        builderTableAssertSaves(1);

    });

    it("25. a name typed, the page left without leaving the field : the rename is saved", () => {

        // A single character : the text itself is not the point.
        builderTableType(1, "name", "s");
        watchFocusLoss();
        builderTableAssertCell(1, "name", "Quantitys");
        builderTableAssertSaves(0);

        // No tick of the fake clock from now on : the save is not the one of a timer (nor of a blur, see
        // leavePageWithoutBlur()).
        leavePageWithoutBlur(1, "name");

        builderTableAssertSaves(1);
        builderTableAssertSavedColumn(0, "name", ["Amount", "Quantitys", "Count"]);
        builderTableAssertSaveAccepted(0);

        reopenTable(false);
        builderTableAssertCell(1, "name", "Quantitys");

    });

    it("26. a save rejected by the server : error, not sent again by itself, sent again (same rows) by Retry", () => {

        builderTableFailSaves();

        // A single character : the text itself is not the point.
        builderTableType(1, "name", "s");
        builderTableBlur(1, "name");

        builderTableAssertSaves(1);
        builderTableCloseErrorDialog();
        builderTableAssertStatus("error");

        // Not sent again by itself.
        builderTableWait(LONG_WAIT);
        builderTableAssertSaves(1);
        builderTableAssertStatus("error");

        builderTableFailSaves(false);
        builderTableRetry();

        builderTableAssertSaves(2);
        builderTableSaves2SameRows();
        builderTableAssertSavedColumn(1, "name", ["Amount", "Quantitys", "Count"]);
        builderTableAssertSaveAccepted(1);
        builderTableAssertStatus("saved");

        // Persisted.
        reopenTable(true);
        builderTableAssertCell(1, "name", "Quantitys");

    });

});

/**
 * The save sent again (Retry : the save 1) has the rows of the failed one (the save 0).
 */
function builderTableSaves2SameRows() {

    builderTableSave(0).then(failed => builderTableSave(1).then(retried => {
        expect(failed.failed, "the save 0 made to fail").to.eq(true);
        expect(retried.rows, "the rows of the save sent again").to.deep.eq(failed.rows);
    }));

}
