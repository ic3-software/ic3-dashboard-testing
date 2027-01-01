import {
    BUILDER_TABLE_DIALOG_TICK,
    BUILDER_TABLE_NAMES,
    BUILDER_TABLE_SAVE_DELAY,
    BuilderTableColumn,
    builderTableAddRow,
    builderTableAssertCell,
    builderTableAssertCellError,
    builderTableAssertColumn,
    builderTableAssertRowsInError,
    builderTableAssertSaveAccepted,
    builderTableAssertSavedColumn,
    builderTableAssertSaves,
    builderTableAssertSelected,
    builderTableAssertStatus,
    builderTableBlur,
    builderTableHandle,
    builderTableInput,
    builderTableMoveRow,
    builderTableOpen,
    builderTableRecordSaves,
    builderTableRows,
    builderTableSave,
    builderTableSelectRow,
    builderTableToggle,
    builderTableType,
    builderTableWait
} from "./builderTableUtils";
import {builderUploadSchema} from "./builderUtils";

/**
 * The rows of an autosaved table of the schema builder (Server UI) : reorder, add / delete, the choices and the
 * booleans of the cells, select all / none (see builderTableUtils). See builderUtils for the prerequisites.
 */

const SCHEMA = "Cypress Table Rows";

// ---------------------------------------------------------------------------------------------------------------------
// Local helpers
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Picks a value of a choice of a row (an autocomplete : Column, Aggregation) : its list, then the option.
 *
 * @param option the text of the option, e.g., "Amount<Double>" (Column) or "Max" (Aggregation).
 */
function chooseCell(row: number, column: BuilderTableColumn, option: string) {

    builderTableInput(row, column).click();
    cy.contains("[role='listbox'] [role='option']", new RegExp("^" + Cypress._.escapeRegExp(option) + "$")).click();

    builderTableInput(row, column).should("have.value", option);
    cy.get("[role='listbox']").should("not.exist");

}

/**
 * A new row (the last one) : its mandatory choices (Column, Aggregation) filled, its name still empty.
 */
function addRowWithChoices() {

    builderTableAddRow();

    const row = BUILDER_TABLE_NAMES.length;

    chooseCell(row, "columnRef", "Amount<Double>");
    chooseCell(row, "aggregationType", "Max");

    return row;

}

/**
 * The row (tr) of a name (an input of the row has that value) : found by its name, not by its position.
 */
function rowNamed(name: string) {

    return builderTableRows().filter((_index, tr) => Array.from(tr.querySelectorAll("input")).some(input => input.value === name));

}

/**
 * Drags a row and drops it at its own position : a drag that really starts (the page puts the dragged row in the drag
 * data), goes over a neighbour, comes back over the row itself and is dropped on it.
 *
 * A drag and drop of HTML5 : its events dispatched (see builderTableMoveRow()). The rows are found by name : the order
 * shown during the drag does not matter.
 */
function dropRowOnItself(name: string, neighbour: string) {

    cy.window().then(win => {

        const dataTransfer = new win.DataTransfer();

        builderTableHandle(rowNamed(name)).trigger("dragstart", {dataTransfer});

        // The drag has started : the page has set the dragged row as the data of the drag.
        cy.wrap(dataTransfer, {log: false}).should(transfer => expect(Array.from(transfer.types), "the data of the drag").not.to.be.empty);

        builderTableHandle(rowNamed(neighbour)).trigger("dragenter", {dataTransfer});
        builderTableHandle(rowNamed(neighbour)).trigger("dragover", {dataTransfer, position: "top"});
        builderTableHandle(rowNamed(neighbour)).trigger("dragover", {dataTransfer, position: "bottom"});

        builderTableHandle(rowNamed(name)).trigger("dragenter", {dataTransfer});
        builderTableHandle(rowNamed(name)).trigger("dragover", {dataTransfer, position: "top"});
        builderTableHandle(rowNamed(name)).trigger("dragover", {dataTransfer, position: "center"});

        builderTableHandle(rowNamed(name)).trigger("drop", {dataTransfer, position: "center"});

        builderTableHandle(rowNamed(name)).trigger("dragend", {dataTransfer});

    });

}

// The data table Facts (uc=DataTable), its Columns tab : a real selector column (selected : the column is used), its
// header selects all / none.

const COLUMNS_TABLE = ".UxModelEditor-root .UxTableCellTextReadOnly-table";

/**
 * Opens the columns of the data table Facts (the test schema as uploaded : Partition, Amount, Quantity, all selected),
 * the saves recorded, the fake clock of the page installed (as builderTableOpen()).
 */
function openDataTableColumns() {

    builderUploadSchema(SCHEMA, "Builder/builder_table.icc-schema");

    builderTableRecordSaves();

    cy.visit("/icCube/console/builder?uc=DataTable&schemaName=" + encodeURIComponent(SCHEMA)
        + "&tableName=" + encodeURIComponent("[In - Memory].[Facts]"));

    cy.contains(".UxModelEditor-root button[role='tab']", "Columns").click();
    cy.get(COLUMNS_TABLE + " tbody tr").should("have.length", 3);

    assertColumnsSelected([true, true, true]);

    cy.clock(Date.now());

}

/**
 * Select all / none : the switch of the header of the selector column.
 */
function clickColumnsSelector() {

    cy.get(COLUMNS_TABLE + " thead .UxTableCellTextReadOnly-selectorSwitch input[role='switch']").click();

}

/**
 * The selector column as shown, row by row.
 */
function assertColumnsSelected(selected: boolean[]) {

    cy.get(COLUMNS_TABLE + " tbody tr").should($rows => {
        const shown = $rows.toArray().map(tr => (tr.querySelector("td:first-child input[role='switch']") as HTMLInputElement).checked);
        expect(shown, "the selected columns").to.deep.eq(selected);
    });

}

/**
 * The selector column in a save (the field columns of the request).
 */
function assertColumnsSavedSelected(index: number, selected: boolean[]) {

    builderTableSave(index).then(save => {

        const columns = (save.requestBody?.model?.fields ?? []).find((field: any) => field.name === "columns");
        const models: any[] = columns?.value?.value?.models ?? [];

        const saved = models.map(model => model.fields.find((field: any) => field.name === "selected")?.value?.value);

        expect(saved, "the selected columns of the save " + index).to.deep.eq(selected);

    });

}

describe("Builder : the rows of a table", () => {

    beforeEach(() => {

        cy.loginServerUI();

    });

    describe("the measures of a measure group", () => {

        beforeEach(() => {

            // The test schema as uploaded : only that schema is changed.
            builderTableOpen(SCHEMA);

        });

        it("a row moved down : saved once, 1s after the drop, in the new order", () => {

            builderTableMoveRow(0, 2);
            builderTableAssertColumn("name", ["Quantity", "Count", "Amount"]);

            // No blur : a change of the table, saved after 1s.
            builderTableAssertSaves(0);

            builderTableWait(BUILDER_TABLE_SAVE_DELAY - 100);
            builderTableAssertSaves(0);

            builderTableWait(100);
            builderTableAssertSaves(1);
            builderTableAssertSavedColumn(0, "name", ["Quantity", "Count", "Amount"]);
            builderTableAssertSaveAccepted(0);

            builderTableWait(10000);
            builderTableAssertSaves(1);

        });

        it("a row moved up : saved once, 1s after the drop, in the new order", () => {

            builderTableMoveRow(2, 0);
            builderTableAssertColumn("name", ["Count", "Amount", "Quantity"]);

            builderTableAssertSaves(0);

            builderTableWait(BUILDER_TABLE_SAVE_DELAY - 100);
            builderTableAssertSaves(0);

            builderTableWait(100);
            builderTableAssertSaves(1);
            builderTableAssertSavedColumn(0, "name", ["Count", "Amount", "Quantity"]);
            builderTableAssertSaveAccepted(0);

            builderTableWait(10000);
            builderTableAssertSaves(1);

        });

        it("a row dropped at its own position : not saved, the order unchanged", () => {

            dropRowOnItself("Quantity", "Count");

            builderTableAssertColumn("name", BUILDER_TABLE_NAMES);

            builderTableWait(10000);
            builderTableAssertSaves(0);

            builderTableAssertColumn("name", BUILDER_TABLE_NAMES);

        });

        it("a new row with an empty name : not saved, even after leaving it and a long wait", () => {

            // Its choices filled : the empty name is its only error.
            const row = addRowWithChoices();

            builderTableInput(row, "name").click();
            builderTableBlur(row, "name");

            builderTableWait(10000);
            builderTableAssertSaves(0);

            builderTableAssertCellError(row, "name", true);
            builderTableAssertRowsInError([row]);
            builderTableAssertStatus("invalid");

        });

        it("a new row : saved once when leaving its name, including the new row", () => {

            // Its choices first : still not saved (the name is empty).
            const row = addRowWithChoices();

            builderTableWait(10000);
            builderTableAssertSaves(0);
            builderTableAssertStatus("invalid");

            builderTableType(row, "name", "Revenue");
            builderTableAssertCell(row, "name", "Revenue");

            // Leaving the name makes the row valid : saved.
            builderTableBlur(row, "name");

            builderTableAssertSaves(1);
            builderTableAssertSavedColumn(0, "name", [...BUILDER_TABLE_NAMES, "Revenue"]);
            builderTableAssertSavedColumn(0, "columnRef", ["Amount", "Quantity", "Partition", "Amount"]);
            builderTableAssertSavedColumn(0, "aggregationType", ["SUM", "SUM", "COUNT", "MAX"]);
            builderTableAssertSaveAccepted(0);
            builderTableAssertRowsInError([]);

            builderTableWait(10000);
            builderTableAssertSaves(1);

        });

        it("a row deleted : saved once, 1s after, without the row", () => {

            // Selecting the row (for the Delete) : not a change, not saved.
            builderTableSelectRow(1);
            builderTableAssertSelected([1]);

            builderTableWait(10000);
            builderTableAssertSaves(0);

            cy.get("[title='Delete Selection'] #models-editor-delete-icon").click();
            cy.contains("[role='dialog']", "Are you sure to delete the selection ?").contains("button", /^Ok$/).click();

            // The closing of the dialog (its transition).
            cy.tick(BUILDER_TABLE_DIALOG_TICK);
            cy.get("[role='dialog']").should("not.exist");

            builderTableAssertColumn("name", ["Amount", "Count"]);

            builderTableWait(BUILDER_TABLE_SAVE_DELAY);
            builderTableAssertSaves(1);
            builderTableAssertSavedColumn(0, "name", ["Amount", "Count"]);
            builderTableAssertSaveAccepted(0);

            builderTableWait(10000);
            builderTableAssertSaves(1);

        });

        it("a boolean of a row : saved at once, a single save", () => {

            builderTableToggle(0, "emptyIsZero");
            builderTableAssertCell(0, "emptyIsZero", true);

            // At once : no time passed for the page.
            builderTableAssertSaves(1);

            builderTableSave(0).then(save => {
                expect(save.rows.map(row => row.name), "the rows of the save").to.deep.eq(BUILDER_TABLE_NAMES);
                expect(save.rows.map(row => row.emptyIsZero === true), "Empty is Zero in the save").to.deep.eq([true, false, false]);
            });
            builderTableAssertSaveAccepted(0);

            builderTableWait(10000);
            builderTableAssertSaves(1);

        });

    });

    describe("the selector column of the columns of a data table", () => {

        beforeEach(() => {

            openDataTableColumns();

        });

        it("select none : saved 1s after, not at once", () => {

            clickColumnsSelector();
            assertColumnsSelected([false, false, false]);

            builderTableAssertSaves(0);

            builderTableWait(BUILDER_TABLE_SAVE_DELAY - 100);
            builderTableAssertSaves(0);

            builderTableWait(100);
            builderTableAssertSaves(1);
            assertColumnsSavedSelected(0, [false, false, false]);
            builderTableAssertSaveAccepted(0);

            builderTableWait(10000);
            builderTableAssertSaves(1);

        });

        it("select all : saved 1s after, not at once", () => {

            // None selected (saved) before.
            clickColumnsSelector();
            assertColumnsSelected([false, false, false]);
            builderTableWait(10000);
            builderTableAssertSaves(1);
            assertColumnsSavedSelected(0, [false, false, false]);

            clickColumnsSelector();
            assertColumnsSelected([true, true, true]);

            builderTableAssertSaves(1);

            builderTableWait(BUILDER_TABLE_SAVE_DELAY - 100);
            builderTableAssertSaves(1);

            builderTableWait(100);
            builderTableAssertSaves(2);
            assertColumnsSavedSelected(1, [true, true, true]);
            builderTableAssertSaveAccepted(1);

            builderTableWait(10000);
            builderTableAssertSaves(2);

        });

    });

});
