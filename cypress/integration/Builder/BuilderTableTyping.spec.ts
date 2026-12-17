import {
    BUILDER_TABLE_SAVE_DELAY,
    builderTableAddRow,
    builderTableAssertCell,
    builderTableAssertSaveAccepted,
    builderTableAssertSavedColumn,
    builderTableAssertSaves,
    builderTableBlur,
    builderTableInput,
    builderTableOpen,
    builderTablePressEnter,
    builderTableSave,
    builderTableType,
    builderTableWait
} from "./builderTableUtils";

/**
 * The typing in an autosaved table of the schema builder (Server UI) : the measures of a measure group (see
 * builderTableUtils). See builderUtils for the prerequisites.
 *
 * The free text of a row (the "description") : its rollupHierarchy.
 */
describe("Builder : typing in a table", () => {

    beforeEach(() => {

        cy.loginServerUI();

        // The test schema as uploaded : only that schema is changed.
        builderTableOpen("Cypress Table Typing");

    });

    /**
     * Leaves the field that has the focus (if any) : e.g., after Enter (the field may keep the focus, or not).
     */
    function leaveField() {

        cy.document().then(doc => (doc.activeElement as HTMLElement | null)?.blur());

    }

    /**
     * Types a text character by character in a cell : each one shown at once (not lost, not replaced).
     */
    function typeEveryCharacter(row: number, initial: string, text: string) {

        text.split("").forEach((character, index) => {
            builderTableType(row, "name", character);
            builderTableAssertCell(row, "name", initial + text.substring(0, index + 1));
        });

    }

    it("1. a new row : every character typed in its name is shown", () => {

        builderTableAddRow();

        typeEveryCharacter(3, "", "Revenue");

    });

    it("2. an existing row (the first) : every character typed in its name is shown", () => {

        typeEveryCharacter(0, "Amount", " Net");

    });

    it("3. an existing row (the last) : every character typed in its name is shown", () => {

        typeEveryCharacter(2, "Count", " All");

    });

    it("4. a name : not saved by a pause in the typing, saved once when leaving the field", () => {

        builderTableType(1, "name", " Sold");

        // A rename : not saved by the pause timer.
        builderTableWait(10000);
        builderTableAssertSaves(0);

        builderTableBlur(1, "name");

        builderTableAssertSaves(1);
        builderTableAssertSavedColumn(0, "name", ["Amount", "Quantity Sold", "Count"]);
        builderTableAssertSaveAccepted(0);

        // Still a single save later.
        builderTableWait(10000);
        builderTableAssertSaves(1);

    });

    it("5. a name : saved once on Enter, with the full name", () => {

        builderTableType(1, "name", " Sold");
        builderTablePressEnter(1, "name");

        builderTableAssertSaves(1);
        builderTableAssertSavedColumn(0, "name", ["Amount", "Quantity Sold", "Count"]);
        builderTableAssertSaveAccepted(0);

        // Leaving the field later : nothing more to save.
        leaveField();
        builderTableWait(10000);
        builderTableAssertSaves(1);

    });

    it("6. a rename in the first row and in the last row : not saved until leaving the field, then saved once", () => {

        // The first row.
        builderTableType(0, "name", " Net");

        builderTableWait(10000);
        builderTableAssertSaves(0);

        builderTableBlur(0, "name");

        builderTableAssertSaves(1);
        builderTableAssertSavedColumn(0, "name", ["Amount Net", "Quantity", "Count"]);
        builderTableAssertSaveAccepted(0);

        // The last row : the same.
        builderTableType(2, "name", " All");

        builderTableWait(10000);
        builderTableAssertSaves(1);

        builderTableBlur(2, "name");

        builderTableAssertSaves(2);
        builderTableAssertSavedColumn(1, "name", ["Amount Net", "Quantity", "Count All"]);
        builderTableAssertSaveAccepted(1);

        builderTableWait(10000);
        builderTableAssertSaves(2);

    });

    it("7. after a save : the page is still editable", () => {

        builderTableType(1, "name", " Sold");
        builderTableBlur(1, "name");

        builderTableAssertSaves(1);
        builderTableAssertSaveAccepted(0);

        // Typing again in the same field : appended to the saved name.
        builderTableType(1, "name", " Units");
        builderTableAssertCell(1, "name", "Quantity Sold Units");

    });

    it("8. the second save carries the revision returned by the first one", () => {

        builderTableType(0, "name", " Net");
        builderTableBlur(0, "name");

        builderTableAssertSaves(1);
        builderTableAssertSavedColumn(0, "name", ["Amount Net", "Quantity", "Count"]);
        builderTableAssertSaveAccepted(0);

        builderTableType(2, "name", " All");
        builderTableBlur(2, "name");

        builderTableAssertSaves(2);
        builderTableAssertSavedColumn(1, "name", ["Amount Net", "Quantity", "Count All"]);
        builderTableAssertSaveAccepted(1);

        builderTableSave(0).then(first => builderTableSave(1).then(second => {
            expect(second.revision, "the revision of the save 1 (the new revision of the save 0)").to.eq(first.savedRevision);
        }));

    });

    it("9. a text : saved after a pause of 1s in the typing", () => {

        builderTableType(0, "rollupHierarchy", "[Partition].[Partition]");

        builderTableWait(BUILDER_TABLE_SAVE_DELAY - 100);
        builderTableAssertSaves(0);

        builderTableWait(100);
        builderTableAssertSaves(1);
        builderTableAssertSavedColumn(0, "rollupHierarchy", ["[Partition].[Partition]", "", ""]);
        builderTableAssertSaveAccepted(0);

    });

    it("10. a text : saved at once when leaving the field before the pause, not saved again by the timer", () => {

        builderTableType(0, "rollupHierarchy", "[Partition].[Partition]");

        // Before any tick of the clock of the page : the save is the blur's.
        builderTableBlur(0, "rollupHierarchy");

        builderTableAssertSaves(1);
        builderTableAssertSavedColumn(0, "rollupHierarchy", ["[Partition].[Partition]", "", ""]);
        builderTableAssertSaveAccepted(0);

        // The time the timer of the pause would have fired : nothing more.
        builderTableWait(BUILDER_TABLE_SAVE_DELAY);
        builderTableAssertSaves(1);

        builderTableWait(10000);
        builderTableAssertSaves(1);

    });

    it("11. a name then a text of the same row : the rename saved at once when moving to the text, the text saved after a pause of 1s", () => {

        builderTableType(1, "name", " Sold");

        // A rename : not saved by the pause timer.
        builderTableWait(10000);
        builderTableAssertSaves(0);

        // Moving to the text (the first action in that cell) leaves the name : the rename is saved at once, before any
        // tick of the clock of the page (the pause of the text cannot have elapsed).
        builderTableInput(1, "rollupHierarchy").click();

        builderTableAssertSaves(1);
        builderTableAssertSavedColumn(0, "name", ["Amount", "Quantity Sold", "Count"]);
        builderTableAssertSavedColumn(0, "rollupHierarchy", ["", "", ""]);

        // The text : still no tick, the save of the rename only.
        builderTableType(1, "rollupHierarchy", "[Partition].[Partition]");
        builderTableAssertSaves(1);

        // Not saved just before the pause of 1s, saved at 1s.
        builderTableWait(BUILDER_TABLE_SAVE_DELAY - 100);
        builderTableAssertSaves(1);

        builderTableWait(100);
        builderTableAssertSaves(2);
        builderTableAssertSavedColumn(1, "name", ["Amount", "Quantity Sold", "Count"]);
        builderTableAssertSavedColumn(1, "rollupHierarchy", ["", "[Partition].[Partition]", ""]);

        builderTableAssertSaveAccepted(0);
        builderTableAssertSaveAccepted(1);

        builderTableSave(0).then(first => builderTableSave(1).then(second => {
            expect(second.revision, "the revision of the save 1 (the new revision of the save 0)").to.eq(first.savedRevision);
        }));

        // Still two saves later.
        builderTableWait(10000);
        builderTableAssertSaves(2);

    });

});
