import {builderUploadSchema} from "./builderUtils";

/**
 * Helpers of the specs of the autosaved TABLE fields of the schema builder (Server UI) : a table of rows (models) of a
 * page, e.g., the measures of a measure group. See builderUtils for the prerequisites.
 *
 * The table under test : the measures of the measure group Facts (Measures > Facts, its Measures tab), the test schema
 * as uploaded (fixtures/Builder/builder_table.icc-schema : 3 measures Amount, Quantity, Count). Its columns :
 *
 *      handle (drag) | selection (select all / none in the header) | name | columnRef | aggregationType |
 *      cellProperties | rollupHierarchy | emptyIsZero (boolean)
 *
 * The autosave of the page (see UxModelEditor / UxFieldsEditor) :
 *
 *      - the name of a row (name) is a rename : saved on blur or Enter, never by the pause timer,
 *      - another text (e.g., rollupHierarchy : a free text) is saved after a pause of 1s in the typing, or at once on blur,
 *      - a change of several rows (e.g., reorder) is a change of the table : saved after 1s ; the selection column of this
 *        table is not a change (the rows to delete, never saved : see BuilderTableRows for a selector column),
 *      - a boolean of a row (emptyIsZero) is saved at once,
 *      - nothing is saved while the page has an error (e.g., an empty name : mandatory).
 *
 * The time : the clock of the page is a fake one (cy.clock(), installed by builderTableOpen()) : the pause of 1s is
 * builderTableWait(1000) (instant), not a real wait. The requests themselves take real time : builderTableWait() ends
 * with a real margin (NETWORK_MARGIN) so that a save started by the tick is recorded (and answered) before the next
 * assertion.
 *
 * The saves : each save of the page (a POST with the header of its edit session, e.g., SaveMeasureGroup ; not the
 * queries of the page) is recorded (see builderTableSaves()) : count, saved rows, revision.
 */

const TABLE_FIXTURE = "Builder/builder_table.icc-schema";

/**
 * A row of the table, as displayed (DOM) and as saved (request body) : the name of its field (model), e.g., name.
 */
export type BuilderTableColumn = "name" | "columnRef" | "aggregationType" | "cellProperties" | "rollupHierarchy" | "emptyIsZero";

/**
 * The caption of the header of a column (without the * of a mandatory column).
 */
const COLUMN_CAPTIONS: Record<BuilderTableColumn, string> = {
    name: "Name",
    columnRef: "Column",
    aggregationType: "Aggregation",
    cellProperties: "Cell Properties",
    rollupHierarchy: "Rollup Hierarchy",
    emptyIsZero: "Empty is Zero",
};

/**
 * The field (table) of the page in the body of its save.
 */
const TABLE_FIELD = "measures";

/**
 * The rows of the table as uploaded (see the fixture).
 */
export const BUILDER_TABLE_NAMES = ["Amount", "Quantity", "Count"];

/**
 * The pause in the typing before a save (and the delay of a change of the table).
 */
export const BUILDER_TABLE_SAVE_DELAY = 1000;

/**
 * A real wait after a tick of the fake clock : the request of a save started by the tick is sent, recorded and
 * answered (the server is remote : dev.iccube.com).
 */
const NETWORK_MARGIN = 750;

/**
 * The closing of a dialog (its transition : timers of the page) : the fake clock of the page passes by this time (see
 * builderTableDeleteRows(), builderTableCloseErrorDialog()).
 */
export const BUILDER_TABLE_DIALOG_TICK = 300;

/**
 * Typing as a (fast) user : a key every 30ms (not instant), far below the pause of the autosave.
 */
const TYPING = {delay: 30} as const;

/**
 * A save of the page : its request (the rows of the table) and its reply.
 */
export interface BuilderTableSave {

    /**
     * e.g., /icCube/ux-api/console/builder/SaveMeasureGroup/?schemaName=...
     */
    url: string;

    /**
     * The time of the request (the real time of Cypress, not the fake clock of the page).
     */
    time: number;

    /**
     * The rows of the table as saved : the value of each field (e.g., {name: "Amount", rollupHierarchy: "", emptyIsZero:
     * undefined, selected: false, ...}) and the errors of the row (if any, by field).
     */
    rows: (Record<string, any> & { errors: Record<string, any[]> })[];

    /**
     * The revision of the page sent with the save (the revision the change applies to).
     */
    revision: number | undefined;

    /**
     * The reply : made to fail (see builderTableFailSaves()) or from the server.
     */
    failed: boolean;
    statusCode?: number;

    /**
     * The new revision of the schema (from the reply of the server), undefined until replied (or failed).
     */
    savedRevision?: number;

    /**
     * The body of the request and of the reply (parsed) : anything else.
     */
    requestBody: any;
    replyBody?: any;

}

/**
 * The saves of the current test (see builderTableRecordSaves()) : the same array for the whole test (cy.wrap() retries
 * on it).
 */
const saves: BuilderTableSave[] = [];

/**
 * The saves made to fail (see builderTableFailSaves()).
 */
let failSaves = false;

function parse(body: any) {
    if (typeof body !== "string") {
        return body;
    }
    try {
        return JSON.parse(body);
    } catch (e) {
        return body;
    }
}

function fieldValue(field: any) {
    return field?.value?.value;
}

/**
 * @param body the body of the request of a save : {model: {fields: [...]}, ...}
 */
function savedRows(body: any): BuilderTableSave["rows"] {

    const table = (body?.model?.fields ?? []).find((field: any) => field.name === TABLE_FIELD);

    return (fieldValue(table)?.models ?? []).map((model: any) => {

        const row: Record<string, any> = {errors: {}};

        for (const field of model.fields) {
            row[field.name] = fieldValue(field);
            field.errors?.length && (row.errors[field.name] = field.errors);
        }

        return row;

    });

}

/**
 * Records the saves of the page (see builderTableSaves()) : to be set up before the page is opened (done by
 * builderTableOpen()).
 */
export function builderTableRecordSaves() {

    cy.then(() => {
        saves.length = 0;
        failSaves = false;
    });

    // The saves of a page of the builder : the header of its edit session (one revision per page visit).
    cy.intercept({method: "POST", headers: {"ic3-edit-session": /.+/}}, req => {

        const requestBody = parse(req.body);

        const save: BuilderTableSave = {
            url: req.url.replace(/^https?:\/\/[^/]+/, ""),
            time: Date.now(),
            rows: savedRows(requestBody),
            revision: fieldValue((requestBody?.model?.fields ?? []).find((field: any) => field.name === "ic3_RevNumber")),
            failed: failSaves,
            requestBody,
        };

        // Counted when sent (not when replied).
        saves.push(save);

        if (failSaves) {
            req.reply({statusCode: 500, body: "Cypress : the save has been made to fail"});
            save.statusCode = 500;
            return;
        }

        req.continue(res => {
            save.statusCode = res.statusCode;
            save.replyBody = parse(res.body);
            save.savedRevision = save.replyBody?.payload?.extra?.revNumber?.value;
        });

    }).as("tableSave");

}

/**
 * The next saves fail (a reply 500, the server is not called) until builderTableFailSaves(false) : the page shows an
 * error dialog (see builderTableCloseErrorDialog()), then the status error with its Retry (see builderTableRetry()).
 */
export function builderTableFailSaves(fail = true) {

    cy.then(() => failSaves = fail);

}

/**
 * Uploads the test schema (see builderUploadSchema()) and opens the table : the measures of the measure group Facts
 * (uc=MeasureGroup, its Measures tab), the saves recorded, the fake clock of the page installed.
 *
 * @param name  e.g., "Cypress Table Harness" : a schema per spec.
 * @param clock false : the real clock (a diagnosis only, e.g., a behaviour that depends on a timer of the page) :
 *              builderTableWait() is then a real wait, the margins (NETWORK_MARGIN) are time of the page too.
 */
export function builderTableOpen(name: string, clock = true) {

    builderUploadSchema(name, TABLE_FIXTURE);

    builderTableRecordSaves();

    // The id of the measure group is created by the upload : opened from the tree of the Measures page.
    cy.visit("/icCube/console/builder?uc=Measures&schemaName=" + encodeURIComponent(name));
    cy.contains(".UxLazyTreeBoardNode-caption", /^Facts$/).click();
    cy.location("search").should("contain", "uc=MeasureGroup");

    cy.contains(".UxModelEditor-root button[role='tab']", "Measures").click();
    builderTableRows().should("have.length", BUILDER_TABLE_NAMES.length);

    // Once loaded : the timers of the page (e.g., the pause of the autosave) are run by builderTableWait() only. The date
    // is now (e.g., the time of the status : Saved · 10:59 AM).
    cy.then(() => fakeClock = clock);
    clock && cy.clock(Date.now());

}

/**
 * The clock of the page is a fake one (see builderTableOpen()).
 */
let fakeClock = true;

/**
 * The time passes for the page (its fake clock) : its timers due run (e.g., the pause of the autosave), then a real
 * margin for the requests they start.
 *
 * @param ms e.g., BUILDER_TABLE_SAVE_DELAY - 100 (not saved yet) or 10000.
 */
export function builderTableWait(ms: number) {

    cy.then(() => {
        if (fakeClock) {
            cy.tick(ms);
            cy.wait(NETWORK_MARGIN);
        } else {
            cy.wait(ms);
        }
    });

}

// ---------------------------------------------------------------------------------------------------------------------
// The table (DOM)
// ---------------------------------------------------------------------------------------------------------------------

const TABLE = ".UxModelEditor-root .UxTableCellTextReadOnly-table";

/**
 * The rows of the table (tr), in their order.
 */
export function builderTableRows() {

    return cy.get(TABLE + " tbody tr");

}

export function builderTableRow(row: number) {

    return builderTableRows().eq(row);

}

/**
 * The drag handle of a row (its first cell) : where the events of a drag and drop are dispatched. Not on the row itself :
 * wider than the page (the table scrolls horizontally), its center is hidden.
 */
export function builderTableHandle(row: Cypress.Chainable<JQuery<HTMLElement>>) {

    return row.find(".UxModelsRowEditor-handleCell");

}

/**
 * A cell (td) : its row (0 the first) and its column, found by the caption of its header (not by position).
 */
export function builderTableCell(row: number, column: BuilderTableColumn) {

    return cy.get(TABLE + " thead th").then($headers => {

        const caption = COLUMN_CAPTIONS[column];
        const index = $headers.toArray().findIndex(th => (th.textContent ?? "").replace(/\*$/, "").trim() === caption);

        expect(index, "the column " + caption + " of the table").to.be.at.least(0);

        return builderTableRow(row).find("td").eq(index);

    });

}

/**
 * The editor of a cell : an input (text), a textarea (cellProperties) or the input of a switch (boolean).
 */
export function builderTableInput(row: number, column: BuilderTableColumn) {

    return builderTableCell(row, column).find(column === "cellProperties" ? "textarea:not([aria-hidden])" : "input").first();

}

// ---------------------------------------------------------------------------------------------------------------------
// The actions
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Types in a cell (a text) : the end of its current text, the focus is kept (not saved on blur yet).
 *
 * @param text Cypress type keys allowed (e.g., "{enter}").
 */
export function builderTableType(row: number, column: BuilderTableColumn, text: string) {

    builderTableInput(row, column).click();
    builderTableInput(row, column).should("have.focus").type(text, TYPING);

}

/**
 * Clears a cell (a text) : the focus is kept.
 */
export function builderTableClear(row: number, column: BuilderTableColumn) {

    builderTableInput(row, column).click();
    builderTableInput(row, column).should("have.focus").type("{selectall}{backspace}", TYPING);

}

/**
 * Leaves the cell (blur) : the cell has the focus.
 */
export function builderTableBlur(row: number, column: BuilderTableColumn) {

    builderTableInput(row, column).should("have.focus").blur();

}

/**
 * Enter in a cell (a text) : the cell has the focus.
 */
export function builderTablePressEnter(row: number, column: BuilderTableColumn) {

    builderTableInput(row, column).should("have.focus").type("{enter}", TYPING);

}

/**
 * Toggles a boolean of a row (a switch).
 */
export function builderTableToggle(row: number, column: BuilderTableColumn) {

    builderTableCell(row, column).find("input[role='switch']").click();

}

/**
 * Adds a row (the + button of the table) : a new last row (empty name : an error until named).
 */
export function builderTableAddRow() {

    builderTableRows().its("length").then(count => {

        cy.get(".UxModelEditor-root .UxTableCellTextReadOnly-fabWidget").click();
        builderTableRows().should("have.length", count + 1);

    });

}

/**
 * The checkbox of a row (selection column) or of the header (select all / none).
 */
function selectionInput(row: number | "header") {

    return row === "header"
        ? cy.get(TABLE + " thead .UxTableCellTextReadOnly-selectionCell input")
        : builderTableRow(row).find(".UxModelsRowEditor-selectionCell input");

}

/**
 * Selects (or unselects) a row : its checkbox.
 */
export function builderTableSelectRow(row: number) {

    selectionInput(row).click();

}

/**
 * Select all (none selected before) or select none (all or some selected before) : the checkbox of the header.
 */
export function builderTableSelectAll(all: boolean) {

    selectionInput("header").click();

    builderTableAssertSelected(all ? "all" : []);

}

/**
 * Closes the dialog of the page (its Ok) : the fake clock of the page passes by BUILDER_TABLE_DIALOG_TICK (its
 * transition).
 *
 * @param text e.g., "Are you sure to delete the selection ?" : contained in the dialog.
 */
function closeDialog(text: string) {

    cy.contains("[role='dialog']", text).contains("button", /^Ok$/).click();

    cy.then(() => fakeClock && cy.tick(BUILDER_TABLE_DIALOG_TICK));
    cy.get("[role='dialog']").should("not.exist");

}

/**
 * Deletes rows : selects them (none selected before), then the Delete Selection of the toolbar of the page and Ok in its
 * dialog (the fake clock of the page passes by BUILDER_TABLE_DIALOG_TICK).
 */
export function builderTableDeleteRows(rows: number[]) {

    builderTableRows().its("length").then(count => {

        builderTableAssertSelected([]);
        rows.forEach(row => builderTableSelectRow(row));

        cy.get("[title='Delete Selection'] #models-editor-delete-icon").click();
        closeDialog("Are you sure to delete the selection ?");

        builderTableRows().should("have.length", count - rows.length);

    });

}

/**
 * A failed save (see builderTableFailSaves()) : the error dialog of the page, closed (Ok ; the fake clock of the page
 * passes by BUILDER_TABLE_DIALOG_TICK).
 *
 * @param text contained in the dialog : the reply of a save made to fail by default.
 */
export function builderTableCloseErrorDialog(text = "unexpected response result [500]") {

    cy.contains("[role='dialog']", "Error").should("contain.text", text);
    closeDialog(text);

}

/**
 * Moves a row (its drag handle) onto another row : the row takes the place of the target (e.g., 0 -> 2 : the first row
 * becomes the last one of 3).
 *
 * A drag and drop of HTML5 (the handle is draggable) : its events are dispatched (one DataTransfer for the whole
 * gesture). The mouse of cypress-real-events (realMouseDown / realMouseMove / realMouseUp) does not start a drag and
 * drop of HTML5 in this browser (no dragstart : tested), hence the events of the drag and drop themselves.
 */
export function builderTableMoveRow(from: number, to: number) {

    cy.window().then(win => {

        const dataTransfer = new win.DataTransfer();
        const step = from < to ? 1 : -1;

        builderTableHandle(builderTableRow(from)).trigger("dragstart", {dataTransfer});

        // Over the rows between, up to the target.
        for (let row = from + step; row !== to + step; row += step) {
            builderTableHandle(builderTableRow(row)).trigger("dragenter", {dataTransfer});
            builderTableHandle(builderTableRow(row)).trigger("dragover", {dataTransfer, position: step > 0 ? "bottom" : "top"});
        }

        builderTableHandle(builderTableRow(to)).trigger("drop", {dataTransfer, position: step > 0 ? "bottom" : "top"});

        // The dragged element may have been rendered again : the handle at its new place.
        builderTableHandle(builderTableRow(to)).trigger("dragend", {dataTransfer});

    });

}

/**
 * The Retry of the status of the autosave (a failed save).
 */
export function builderTableRetry() {

    cy.contains("[data-cy='builder-autosave-status'] button", "Retry").click();

}

// ---------------------------------------------------------------------------------------------------------------------
// The assertions
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The value of a cell : a text (as displayed in its input) or a boolean (the switch).
 */
export function builderTableAssertCell(row: number, column: BuilderTableColumn, value: string | boolean) {

    if (typeof value === "boolean") {
        builderTableCell(row, column).find("input[role='switch']").should(value ? "be.checked" : "not.be.checked");
    } else {
        builderTableInput(row, column).should("have.value", value);
    }

}

/**
 * The values of a column, row by row (e.g., the names : the order of the rows).
 */
export function builderTableAssertColumn(column: BuilderTableColumn, values: string[]) {

    builderTableRows().should("have.length", values.length);
    values.forEach((value, row) => builderTableAssertCell(row, column, value));

}

/**
 * The error of a cell of a row (e.g., an empty name : mandatory) : the cell is marked (tablecellerror), or not.
 */
export function builderTableAssertCellError(row: number, column: BuilderTableColumn, error: boolean) {

    builderTableCell(row, column).should(error ? "have.class" : "not.have.class", "tablecellerror");

}

/**
 * The rows of the table in error (a cell marked) : e.g., [] (none).
 */
export function builderTableAssertRowsInError(rows: number[]) {

    builderTableRows().should($rows => {
        const inError = $rows.toArray().map((tr, index) => tr.querySelector("td.tablecellerror") ? index : -1).filter(index => index >= 0);
        expect(inError, "the rows in error").to.deep.eq(rows);
    });

}

/**
 * The selected rows (their checkbox) : e.g., [0, 2], [] (none) or "all".
 */
export function builderTableAssertSelected(rows: number[] | "all") {

    builderTableRows().should($rows => {
        const checked = $rows.toArray().map((tr, index) => (tr.querySelector(".UxModelsRowEditor-selectionCell input") as HTMLInputElement).checked ? index : -1).filter(index => index >= 0);
        expect(checked, "the selected rows").to.deep.eq(rows === "all" ? $rows.toArray().map((_tr, index) => index) : rows);
    });

}

/**
 * The status of the autosave (top bar) : data-cy-status of [data-cy='builder-autosave-status'].
 *
 * @param status pending (Editing...), saving (Saving...), saved (Saved · time), invalid (Not saved : n error(s)), error
 *               (Not saved + Retry).
 * @param text   e.g., "Not saved : 1 error(s)" : contained.
 */
export function builderTableAssertStatus(status: "pending" | "saving" | "saved" | "invalid" | "error", text?: string) {

    cy.get("[data-cy='builder-autosave-status']").should("have.attr", "data-cy-status", status);
    text && cy.get("[data-cy='builder-autosave-status']").should("contain.text", text);

}

// ---------------------------------------------------------------------------------------------------------------------
// The saves
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The saves of the test so far (the array itself : assertions on it are retried).
 */
export function builderTableSaves(): Cypress.Chainable<BuilderTableSave[]> {

    return cy.wrap(saves, {log: false});

}

/**
 * Exactly count saves so far (e.g., 0 : no save yet ; 1 : exactly one save ; still 1 later) : the expected saves are
 * waited for (sent), then a real margin : none more.
 *
 * The clock of the page is fake : a pause in the typing is builderTableWait(), a real wait does not run its timers.
 */
export function builderTableAssertSaves(count: number) {

    builderTableSaves().should("have.length.at.least", count);
    cy.wait(NETWORK_MARGIN);
    builderTableSaves().should(all => expect(all.length, "the saves : " + JSON.stringify(all.map(save => save.rows.map(row => row.name)))).to.eq(count));

}

/**
 * A save (0 the first ; -1 the last), replied (or failed) : its rows, revision...
 */
export function builderTableSave(index: number): Cypress.Chainable<BuilderTableSave> {

    return builderTableSaves()
        .should(all => {
            const save = all.at(index);
            expect(save, "the save " + index).to.exist;
            expect(save!.statusCode, "the reply of the save " + index).to.exist;
        })
        .then(all => all.at(index)!);

}

/**
 * The value of a column in the rows of a save (e.g., the names : their order).
 */
export function builderTableAssertSavedColumn(index: number, column: BuilderTableColumn, values: any[]) {

    builderTableSave(index).then(save => expect(save.rows.map(row => row[column]), "the " + column + " of the save " + index).to.deep.eq(values));

}

/**
 * A save has been accepted by the server : a new revision (the next one of the save before, if any).
 */
export function builderTableAssertSaveAccepted(index: number) {

    builderTableSave(index).then(save => {

        expect(save.failed, "the save " + index + " made to fail").to.eq(false);
        expect(save.statusCode, "the HTTP status of the save " + index).to.eq(200);
        expect(save.replyBody?.status, "the reply of the save " + index + " : " + JSON.stringify(save.replyBody)).to.eq("ok");
        expect(save.savedRevision, "the new revision of the save " + index).to.be.a("number");
        expect(save.savedRevision!, "the new revision of the save " + index).to.be.greaterThan(save.revision ?? -1);

    });

}
